import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Search, Package, Truck, CheckCircle, Clock } from 'lucide-react';
import { supabase, Order } from '../../lib/supabase';
import toast from 'react-hot-toast';

const schema = yup.object().shape({
  trackingNumber: yup.string().required('Tracking number is required'),
});

interface TrackingFormData {
  trackingNumber: string;
}

const OrderTracking: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TrackingFormData>({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data: TrackingFormData) => {
    setLoading(true);
    console.log('🔍 Tracking order:', data.trackingNumber);

    try {
      const { data: orderData, error } = await supabase
        .from('orders')
        .select(`
          *,
          items:order_items(
            *,
            product:products(*)
          ),
          shipping_address:shipping_addresses(*)
        `)
        .eq('order_number', data.trackingNumber)
        .single();

      if (error) {
        console.error('❌ Error tracking order:', error);
        toast.error('Order not found. Please check your order number.');
        setOrder(null);
        return;
      }

      console.log('✅ Order found:', orderData);
      setOrder(orderData);
    } catch (error) {
      console.error('Error tracking order:', error);
      toast.error('Failed to track order. Please try again.');
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Pending':
        return <Clock className="w-8 h-8 text-yellow-500" />;
      case 'Shipped':
        return <Truck className="w-8 h-8 text-blue-500" />;
      case 'Delivered':
        return <CheckCircle className="w-8 h-8 text-green-500" />;
      default:
        return <Package className="w-8 h-8 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Shipped':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Delivered':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <div className="flex items-center gap-4 mb-6">
        <div className="bg-primary-100 p-3 rounded-full">
          <Search className="w-8 h-8 text-primary-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Track Your Order</h2>
          <p className="text-gray-600">Enter your tracking number to see order status</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mb-8">
        <div className="flex gap-4">
          <div className="flex-1">
            <input
              type="text"
              {...register('trackingNumber')}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
              placeholder="Enter order number (e.g., ZT20250101-1234)"
            />
            {errors.trackingNumber && (
              <p className="text-red-500 text-sm mt-1">{errors.trackingNumber.message}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            <Search size={18} />
            {loading ? 'Tracking...' : 'Track Order'}
          </button>
        </div>
      </form>

      {order && (
        <div className="bg-gray-50 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Order #{order.order_number}</h3>
              <p className="text-gray-600">Order Number: {order.order_number}</p>
            </div>
            <div className={`px-4 py-2 rounded-full border ${getStatusColor(order.status)}`}>
              <div className="flex items-center gap-2">
                {getStatusIcon(order.status)}
                <span className="font-semibold">{order.status}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-gray-800 mb-2">Order Items</h4>
                <div className="bg-white rounded-lg p-4">
                  <div className="space-y-3">
                    {order.items?.map((item: any) => (
                      <div key={item.id} className="flex items-center gap-3 p-2 border border-gray-100 rounded">
                        <img
                          src={item.product?.image_url}
                          alt={item.product?.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                        <div className="flex-1">
                          <h6 className="font-medium text-gray-800 text-sm">{item.product?.name}</h6>
                          <p className="text-xs text-gray-600">Qty: {item.quantity} × ৳{item.unit_price.toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-primary-600 text-sm">
                            ৳{item.total_price.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-gray-800 mb-2">Order Information</h4>
                <div className="bg-white rounded-lg p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Order ID:</span>
                    <span className="font-medium">{order.id.slice(0, 8)}...</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Order Date:</span>
                    <span className="font-medium">{new Date(order.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Method:</span>
                    <span className="font-medium">{order.payment_method?.replace('_', ' ').toUpperCase() || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Status:</span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${order.payment_status === 'paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {order.payment_status.charAt(0).toUpperCase() + order.payment_status.slice(1)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-gray-800 mb-2">Customer Information</h4>
                <div className="bg-white rounded-lg p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Name:</span>
                    <span className="font-medium">{order.customer_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Email:</span>
                    <span className="font-medium">{order.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Phone:</span>
                    <span className="font-medium">{order.phone}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-gray-800 mb-2">Order Summary</h4>
                <div className="bg-white rounded-lg p-4">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subtotal:</span>
                      <span className="font-medium">৳{order.subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Shipping:</span>
                      <span className="font-medium">৳{order.shipping_cost.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tax:</span>
                      <span className="font-medium">৳{order.tax_amount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold border-t pt-2">
                      <span>Total:</span>
                      <span className="text-primary-600">৳{order.total_amount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-primary-50 rounded-lg">
            <h4 className="font-semibold text-primary-800 mb-2">Order Status Timeline</h4>
            <div className="flex items-center justify-between">
              <div className={`flex items-center gap-2 ${order.status === 'pending' ? 'text-primary-600' : 'text-gray-400'}`}>
                <Clock size={20} />
                <span className="text-sm font-medium">Pending</span>
              </div>
              <div className={`flex items-center gap-2 ${order.status === 'confirmed' ? 'text-primary-600' : 'text-gray-400'}`}>
                <CheckCircle size={20} />
                <span className="text-sm font-medium">Confirmed</span>
              </div>
              <div className={`flex items-center gap-2 ${order.status === 'shipped' ? 'text-primary-600' : 'text-gray-400'}`}>
                <Truck size={20} />
                <span className="text-sm font-medium">Shipped</span>
              </div>
              <div className={`flex items-center gap-2 ${order.status === 'delivered' ? 'text-primary-600' : 'text-gray-400'}`}>
                <CheckCircle size={20} />
                <span className="text-sm font-medium">Delivered</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {!order && !loading && (
        <div className="text-center py-12">
          <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-600 mb-2">Enter Order Number</h3>
          <p className="text-gray-500">
            Enter your order number above to view your order status and delivery information.
          </p>
        </div>
      )}
    </div>
  );
};

export default OrderTracking;