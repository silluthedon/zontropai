import { useState, useEffect } from 'react';
import { ShoppingCart, Star } from 'lucide-react';
import { supabase, Product } from '../lib/supabase';
import { useCart } from '../contexts/CartContext';
import { useAuth } from './auth/AuthContext';

// Fallback products that are always available
const fallbackProducts: Product[] = [
  {
    id: 'fallback-1',
    name: 'Professional Screwdriver Set',
    description: 'High-quality precision screwdriver kit with multiple sizes for automotive work. Includes Phillips, flathead, and Torx drivers.',
    price: 800,
    image_url: 'https://images.pexels.com/photos/162553/keys-workshop-mechanic-tools-162553.jpeg',
    created_at: new Date().toISOString(),
  },
  {
    id: 'fallback-2',
    name: 'Adjustable Wrench Kit',
    description: 'Professional adjustable wrench set for various automotive applications. Durable chrome finish with comfortable grip.',
    price: 1200,
    image_url: 'https://images.pexels.com/photos/209235/pexels-photo-209235.jpeg',
    created_at: new Date().toISOString(),
  },
  {
    id: 'fallback-3',
    name: 'Digital Tire Pressure Gauge',
    description: 'Accurate digital tire pressure measurement tool for optimal performance. Easy-to-read LCD display.',
    price: 500,
    image_url: 'https://images.pexels.com/photos/13861/IMG_3496.jpg',
    created_at: new Date().toISOString(),
  },
  {
    id: 'fallback-4',
    name: 'Hydraulic Car Jack',
    description: 'Heavy-duty hydraulic jack for safe vehicle lifting. Professional grade with safety features.',
    price: 3500,
    image_url: 'https://images.pexels.com/photos/279906/pexels-photo-279906.jpeg',
    created_at: new Date().toISOString(),
  },
  {
    id: 'fallback-5',
    name: 'Complete Socket Set',
    description: 'Comprehensive socket set with ratchet and extensions. Includes metric and standard sizes.',
    price: 1500,
    image_url: 'https://images.pexels.com/photos/209235/pexels-photo-209235.jpeg',
    created_at: new Date().toISOString(),
  },
];

const Products: React.FC = () => {
  const [products, setProducts] = useState<Product[]>(fallbackProducts);
  const [loading, setLoading] = useState(false);
  const { addToCart } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    fetchProducts();
  }, [user]);

  const fetchProducts = async () => {
    setLoading(true);

    try {
      const { data, error: fetchError } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError || !data || data.length === 0) {
        setProducts(fallbackProducts);
      } else {
        setProducts(data);
      }
    } catch (error) {
      setProducts(fallbackProducts);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product: Product) => {
    addToCart(product);
  };

  // Always show products, never show empty state
  const displayProducts = products.length > 0 ? products : fallbackProducts;

  return (
    <section id="products" className="py-16 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            Our Products
          </h2>
          <p className="text-lg text-gray-600">
            Quality car tools for every automotive need
          </p>
        </div>

        {loading && products.length === 0 ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {displayProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2"
              >
                <div className="relative overflow-hidden">
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-64 object-cover transition-transform duration-300 hover:scale-110"
                    loading="lazy"
                  />
                  <div className="absolute top-4 right-4">
                    <div className="bg-white bg-opacity-90 backdrop-blur-sm rounded-full p-2">
                      <Star className="w-5 h-5 text-yellow-500 fill-current" />
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <h3 className="text-xl font-bold text-gray-800 mb-3 line-clamp-2">
                    {product.name}
                  </h3>
                  <p className="text-gray-600 mb-4 line-clamp-2 leading-relaxed">
                    {product.description}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-bold text-primary-600">
                      ৳{product.price.toLocaleString()}
                    </div>
                    <button
                      onClick={() => handleAddToCart(product)}
                      className="bg-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-700 transition-all duration-200 transform hover:scale-105 flex items-center gap-2 shadow-md"
                    >
                      <ShoppingCart size={18} />
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </section>
  );
};

export default Products;