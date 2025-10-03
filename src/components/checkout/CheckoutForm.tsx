import React, { useState, useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { X, CreditCard, MapPin, Truck, Calculator } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../auth/AuthContext';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

// --- Type Definitions ---
interface ShippingAddress {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  address_line_1: string;
  address_line_2: string | null;
  city: string;
  postal_code: string | null;
  is_default: boolean;
  created_at: string;
}

interface UserProfile {
  id: string;
  full_name: string | null;
  phone: string | null;
}

interface CartItem {
  product: {
    id: string;
    name: string;
    price: number;
    image_url: string;
  };
  quantity: number;
}

interface CartContextType {
    items: CartItem[];
    total: number;
    clearCart: () => void;
}


interface CheckoutFormData {
  customerName: string;
  email: string;
  phone: string;
  paymentMethod: 'cash_on_delivery' | 'bkash' | 'nagad' | 'rocket' | 'bank_transfer' | string;
  notes: string;
  useExistingAddress: boolean;
  shippingAddressId: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postalCode: string;
  saveAddress: boolean;
}

interface CheckoutFormProps {
  isOpen: boolean;
  onClose: () => void;
}

// --- Yup Validation Schema ---
const schema = yup.object().shape({
  customerName: yup.string().required('Full name is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  phone: yup.string()
    .matches(/^\+880\d{10}$/, 'Phone must be in +880XXXXXXXXXX format')
    .required('Phone number is required'),
  paymentMethod: yup.string().required('Please select a payment method'),
  notes: yup.string(),
  useExistingAddress: yup.boolean(),
  shippingAddressId: yup.string().when('useExistingAddress', {
    is: true,
    then: (schema) => schema.required('Please select a shipping address'),
    otherwise: (schema) => schema.notRequired(),
  }),
  addressLine1: yup.string().when('useExistingAddress', {
    is: false,
    then: (schema) => schema.required('Address line 1 is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
  addressLine2: yup.string().notRequired(),
  city: yup.string().when('useExistingAddress', {
    is: false,
    then: (schema) => schema.required('City is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
  postalCode: yup.string().notRequired(),
  saveAddress: yup.boolean(),
});

// --- React Component ---

const CheckoutForm: React.FC<CheckoutFormProps> = ({ isOpen, onClose }) => {
  const [submitting, setSubmitting] = useState(false);
  const [shippingAddresses, setShippingAddresses] = useState<ShippingAddress[]>([]);
  const [shippingCost, setShippingCost] = useState(100); // Default shipping cost
  const [taxRate] = useState(0.05); // 5% tax rate
  
  const { cart, clearCart } = useCart() as { cart: CartContextType, clearCart: () => void }; 
  const { user, profile } = useAuth() as { user: any, profile: UserProfile | null }; 

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      customerName: '',
      email: '',
      phone: '+880',
      paymentMethod: '',
      notes: '',
      useExistingAddress: false,
      shippingAddressId: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      postalCode: '',
      saveAddress: false,
    },
  });

  const watchUseExistingAddress = watch('useExistingAddress');
  const watchCity = watch('city');

  // Calculate totals
  const subtotal = cart.total || 0;
  const taxAmount = Math.round(subtotal * taxRate);
  const totalAmount = subtotal + shippingCost + taxAmount;

  // Update shipping cost based on city
  useEffect(() => {
    if (watchCity) {
      const city = watchCity.toLowerCase();
      if (city.includes('dhaka') || city.includes('ঢাকা')) {
        setShippingCost(60);
      } else if (city.includes('chittagong') || city.includes('sylhet') || city.includes('চট্টগ্রাম') || city.includes('সিলেট')) {
        setShippingCost(120);
      } else {
        setShippingCost(150);
      }
    } else {
        setShippingCost(150);
    }
  }, [watchCity]);

  
  const fetchShippingAddresses = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('shipping_addresses')
        .select('*')
        .eq('user_id', userId)
        .order('is_default', { ascending: false });

      if (error) throw error;
      setShippingAddresses(data as ShippingAddress[] || []);
      return data as ShippingAddress[] || [];
    } catch (error) {
      console.error('Error fetching shipping addresses:', error);
      toast.error('Failed to load shipping addresses.');
      return [];
    }
  };

  const populateUserData = (addresses: ShippingAddress[]) => {
    if (user && profile) {
      setValue('customerName', profile.full_name || '');
      setValue('email', user.email || '');
      setValue('phone', profile.phone || '+880');
      
      if (addresses.length > 0) {
        setValue('useExistingAddress', true);
        const defaultAddress = addresses.find(addr => addr.is_default) || addresses[0];
        if (defaultAddress) {
          setValue('shippingAddressId', defaultAddress.id);
        }
      } else {
        setValue('useExistingAddress', false);
      }
    }
  };

  useEffect(() => {
    if (isOpen && user?.id) {
      fetchShippingAddresses(user.id).then((addresses) => {
        populateUserData(addresses);
      });
    }
    if (!isOpen) {
        reset();
        setShippingCost(100);
    }
  }, [isOpen, user, profile, reset, setValue]);

  const saveShippingAddress = async (addressData: CheckoutFormData) => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from('shipping_addresses')
        .insert({
          user_id: user.id,
          name: addressData.customerName,
          phone: addressData.phone,
          address_line_1: addressData.addressLine1,
          address_line_2: addressData.addressLine2 || null,
          city: addressData.city,
          postal_code: addressData.postalCode || null,
          is_default: shippingAddresses.length === 0,
        })
        .select('id')
        .single();

      if (error) throw error;
      return data.id;
    } catch (error) {
      console.error('Error saving shipping address:', error);
      toast.error('Failed to save new shipping address.');
      return null;
    }
  };

  const checkInventory = async (): Promise<boolean> => {
    const inventoryChecks = await Promise.all(
        cart.items.map(async (item) => {
          const { data, error } = await supabase
            .from('inventory')
            .select('stock_quantity, reserved_quantity')
            .eq('product_id', item.product.id)
            .single();
  
          if (error || !data) {
            return { product: item.product, available: false, stock: 0 };
          }
  
          const availableStock = (data.stock_quantity || 0) - (data.reserved_quantity || 0);
          return {
            product: item.product,
            available: availableStock >= item.quantity,
            stock: availableStock,
            requested: item.quantity,
          };
        })
      );
  
      const unavailableItems = inventoryChecks.filter(check => !check.available);
      if (unavailableItems.length > 0) {
        const messages = unavailableItems.map(item => 
          `${item.product.name}: Only ${item.stock} available (requested ${item.requested})`
        );
        toast.error(`Insufficient stock:\n${messages.join('\n')}`, { duration: 6000 });
        return false;
      }
  
      return true;
  };

  const reserveInventory = async (): Promise<boolean> => {
    try {
        const reservations = await Promise.all(
          cart.items.map(async (item) => {
            const { data, error } = await supabase.rpc('reserve_inventory', {
              p_product_id: item.product.id,
              p_quantity: item.quantity,
            });
  
            if (error) throw error;
            return { product_id: item.product.id, quantity: item.quantity, success: data };
          })
        );
  
        const failedReservations = reservations.filter(r => !r.success);
        if (failedReservations.length > 0) {
          await Promise.all(
            reservations
              .filter(r => r.success)
              .map(r => supabase.rpc('release_inventory', {
                p_product_id: r.product_id,
                p_quantity: r.quantity,
              }))
          );
          toast.error('Failed to reserve inventory for some items. Try again.');
          return false;
        }
  
        return true;
      } catch (error) {
        console.error('Error reserving inventory:', error);
        toast.error('An unexpected error occurred during inventory reservation.');
        return false;
      }
  };

  const onSubmit = async (data: CheckoutFormData) => {
    if (!user) {
      toast.error('Please log in to place an order');
      return;
    }

    if (cart.items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    setSubmitting(true);

    try {
      const inventoryAvailable = await checkInventory();
      if (!inventoryAvailable) {
        setSubmitting(false);
        return;
      }

      const inventoryReserved = await reserveInventory();
      if (!inventoryReserved) {
        setSubmitting(false);
        return;
      }

      let shippingAddressId: string | null = data.shippingAddressId;
      if (!data.useExistingAddress) {
        // Force save new address if one is entered (as shipping_address_id is required for the order)
        shippingAddressId = await saveShippingAddress(data);
        if (!shippingAddressId) {
            toast.error('Failed to save shipping address. Order placement aborted.');
            setSubmitting(false);
            return;
        }
      }
      
      if (!shippingAddressId) {
        toast.error('A valid shipping address is required.');
        setSubmitting(false);
        return;
      }

      const orderData = {
        user_id: user.id,
        customer_name: data.customerName,
        email: data.email,
        phone: data.phone,
        shipping_address_id: shippingAddressId,
        subtotal: subtotal,
        shipping_cost: shippingCost,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        payment_method: data.paymentMethod,
        notes: data.notes,
        status: 'pending',
        payment_status: 'pending',
      };

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert(orderData)
        .select('id, order_number')
        .single();

      if (orderError) throw orderError;
      if (!order) throw new Error('Order creation failed to return data.');


      const orderItems = cart.items.map(item => ({
        order_id: order.id,
        product_id: item.product.id,
        quantity: item.quantity,
        unit_price: item.product.price,
        total_price: item.product.price * item.quantity,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      await supabase.from('order_notifications').insert({
        order_id: order.id,
        notification_type: 'order_confirmation',
        recipient_email: data.email,
        subject: `Order Confirmation - ${order.order_number || order.id}`,
        content: `Your order ${order.order_number || order.id} has been placed successfully. Total: ৳${totalAmount.toLocaleString()}`,
        status: 'pending',
      });

      await supabase.from('payment_transactions').insert({
        order_id: order.id,
        payment_method: data.paymentMethod,
        amount: totalAmount,
        currency: 'BDT',
        status: 'pending',
      });


      toast.success(
        `Order ${order.order_number || order.id} placed successfully! 
        Total: ৳${totalAmount.toLocaleString()}
        You will receive a confirmation email shortly.`,
        { duration: 5000 }
      );

      clearCart();
      onClose();
    } catch (error: any) {
      console.error('Error placing order:', error);
      toast.error('Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[95vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="bg-primary-100 p-2 rounded-full">
                <CreditCard className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Advanced Checkout</h2>
                <p className="text-gray-600">Complete your order with enhanced features</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Form */}
            <div className="lg:col-span-2">
              <form onSubmit={handleSubmit(onSubmit as SubmitHandler<CheckoutFormData>)} className="space-y-6">
                {/* Customer Information */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">Customer Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        {...register('customerName')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="Enter your full name"
                      />
                      {errors.customerName && (
                        <p className="text-red-500 text-sm mt-1">{errors.customerName.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email *
                      </label>
                      <input
                        type="email"
                        {...register('email')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors" // BG-gray-50 removed to make it look editable
                        placeholder="your@email.com"
                        // readOnly প্রপার্টিটি এখান থেকে সরানো হয়েছে
                      />
                      {errors.email && (
                        <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        {...register('phone')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        placeholder="+8801234567890"
                      />
                      {errors.phone && (
                        <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Shipping Address */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <MapPin className="w-5 h-5 text-primary-600" />
                    <h3 className="font-semibold text-gray-800">Shipping Address</h3>
                  </div>

                  {shippingAddresses.length > 0 && (
                    <div className="mb-4">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          {...register('useExistingAddress')}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                          onChange={(e) => {
                            setValue('useExistingAddress', e.target.checked);
                            // Clear fields on switch
                            if (e.target.checked) {
                                setValue('addressLine1', '');
                                setValue('city', '');
                            } else {
                                setValue('shippingAddressId', '');
                            }
                          }}
                        />
                        <span className="text-sm font-medium text-gray-700">
                          Use saved address
                        </span>
                      </label>
                    </div>
                  )}

                  {watchUseExistingAddress && shippingAddresses.length > 0 ? (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select Address *
                      </label>
                      <select
                        {...register('shippingAddressId')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                      >
                        <option value="">Select an address</option>
                        {shippingAddresses.map((address) => (
                          <option key={address.id} value={address.id}>
                            {address.name} - {address.address_line_1}, {address.city}
                            {address.is_default && ' (Default)'}
                          </option>
                        ))}
                      </select>
                      {errors.shippingAddressId && (
                        <p className="text-red-500 text-sm mt-1">{errors.shippingAddressId.message}</p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* New Address Fields */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Address Line 1 *
                        </label>
                        <input
                          type="text"
                          {...register('addressLine1')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                          placeholder="House/Building number, Street name"
                        />
                        {errors.addressLine1 && (
                          <p className="text-red-500 text-sm mt-1">{errors.addressLine1.message}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Address Line 2
                        </label>
                        <input
                          type="text"
                          {...register('addressLine2')}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                          placeholder="Apartment, suite, unit, etc. (optional)"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            City *
                          </label>
                          <input
                            type="text"
                            {...register('city')}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                            placeholder="City name"
                          />
                          {errors.city && (
                            <p className="text-red-500 text-sm mt-1">{errors.city.message}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Postal Code
                          </label>
                          <input
                            type="text"
                            {...register('postalCode')}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                            placeholder="Postal code (optional)"
                          />
                        </div>
                      </div>

                      {user && (
                        <div>
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              {...register('saveAddress')}
                              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                            />
                            <span className="text-sm font-medium text-gray-700">
                              Save this address for future orders
                            </span>
                          </label>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Payment Method */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">Payment Method</h3>
                  <div className="space-y-3">
                    {[
                      { value: 'cash_on_delivery', label: 'Cash on Delivery', icon: '💵' },
                      { value: 'bkash', label: 'bKash', icon: '📱' },
                      { value: 'nagad', label: 'Nagad', icon: '💳' },
                      { value: 'rocket', label: 'Rocket', icon: '🚀' },
                      { value: 'bank_transfer', label: 'Bank Transfer', icon: '🏦' },
                    ].map((method) => (
                      <label key={method.value} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-white transition-colors cursor-pointer">
                        <input
                          type="radio"
                          {...register('paymentMethod')}
                          value={method.value}
                          className="text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-lg">{method.icon}</span>
                        <span className="font-medium text-gray-700">{method.label}</span>
                      </label>
                    ))}
                  </div>
                  {errors.paymentMethod && (
                    <p className="text-red-500 text-sm mt-2">{errors.paymentMethod.message}</p>
                  )}
                </div>

                {/* Order Notes */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">Order Notes (Optional)</h3>
                  <textarea
                    {...register('notes')}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors resize-none"
                    placeholder="Any special instructions for your order..."
                  />
                </div>

                {/* Submit Button */}
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || cart.items.length === 0}
                    className="px-8 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2"
                  >
                    <CreditCard size={18} />
                    {submitting ? 'Processing Order...' : `Place Order - ৳${totalAmount.toLocaleString()}`}
                  </button>
                </div>
              </form>
            </div>

            {/* Right Column - Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-gray-50 rounded-lg p-6 sticky top-6">
                <h3 className="font-semibold text-gray-800 mb-4">Order Summary</h3>
                
                {/* Order Items */}
                <div className="space-y-3 mb-6">
                  {cart.items.map((item) => (
                    <div key={item.product.id} className="flex items-center gap-3 p-3 bg-white rounded-lg">
                      <img
                        src={item.product.image_url}
                        alt={item.product.name}
                        className="w-12 h-12 object-cover rounded-lg"
                      />
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-800 text-sm">{item.product.name}</h4>
                        <p className="text-xs text-gray-600">Qty: {item.quantity}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-gray-800">৳{(item.product.price * item.quantity).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Cost Breakdown */}
                <div className="space-y-3 border-t pt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium">৳{subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 flex items-center gap-1">
                      <Truck size={14} />
                      Shipping:
                    </span>
                    <span className="font-medium">৳{shippingCost.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 flex items-center gap-1">
                      <Calculator size={14} />
                      Tax (5%):
                    </span>
                    <span className="font-medium">৳{taxAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-3">
                    <span>Total:</span>
                    <span className="text-primary-600">৳{totalAmount.toLocaleString()}</span>
                  </div>
                </div>

                {/* Shipping Info */}
                <div className="mt-6 p-3 bg-primary-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Truck className="w-4 h-4 text-primary-600" />
                    <span className="text-sm font-medium text-primary-800">Shipping Information</span>
                  </div>
                  <div className="text-xs text-primary-700">
                    <p>• Dhaka: ৳60 (1-2 days)</p>
                    <p>• Major Cities: ৳120 (2-3 days)</p>
                    <p>• Other Areas: ৳150 (3-5 days)</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutForm;