/*
  # Initialize Complete ZontropaTi Database Schema

  1. New Tables
    - `products` - Store car tool products
    - `orders` - Store customer orders
    - `contacts` - Store contact form submissions
    - `user_profiles` - Store user profile information
    - `admin_users` - Store admin credentials

  2. Security
    - Enable RLS on all tables
    - Products: Public read access, authenticated write
    - Orders: Public insert, authenticated read/update
    - Contacts: Public insert, authenticated read
    - User Profiles: Users manage their own profiles

  3. Functions & Triggers
    - Auto-generate tracking numbers for orders
    - Auto-create user profiles on signup

  4. Sample Data
    - Insert 5 sample car tool products
    - Create default admin user
*/

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  price integer NOT NULL,
  image_url text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  product_id uuid REFERENCES products(id),
  user_id uuid,
  quantity integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'Pending',
  order_date timestamptz DEFAULT now(),
  tracking_number text UNIQUE
);

-- Create contacts table
CREATE TABLE IF NOT EXISTS contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  message text NOT NULL,
  timestamp timestamptz DEFAULT now()
);

-- Create user_profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY,
  full_name text DEFAULT '',
  phone text DEFAULT '+880',
  address text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Add foreign key constraints
DO $$
BEGIN
  ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_id_fkey;
  ALTER TABLE user_profiles 
  ADD CONSTRAINT user_profiles_id_fkey 
  FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_user_id_fkey;
  ALTER TABLE orders 
  ADD CONSTRAINT orders_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;

-- Enable RLS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Policies for PRODUCTS
CREATE POLICY "products_public_select" ON products FOR SELECT TO public USING (true);
CREATE POLICY "products_auth_all" ON products FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Policies for ORDERS
CREATE POLICY "orders_public_insert" ON orders FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "orders_auth_select" ON orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "orders_auth_update" ON orders FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "orders_user_select" ON orders FOR SELECT TO authenticated USING (auth.uid() = user_id OR user_id IS NULL);

-- Policies for CONTACTS
CREATE POLICY "contacts_public_insert" ON contacts FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "contacts_auth_select" ON contacts FOR SELECT TO authenticated USING (true);

-- Policies for USER_PROFILES
CREATE POLICY "profiles_user_all" ON user_profiles FOR ALL TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Policies for ADMIN_USERS
CREATE POLICY "admin_users_auth_select" ON admin_users FOR SELECT TO authenticated USING (true);

-- Grant permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON products TO anon, authenticated;
GRANT INSERT ON orders TO anon, authenticated;
GRANT INSERT ON contacts TO anon, authenticated;

-- Function to generate tracking numbers
CREATE OR REPLACE FUNCTION generate_tracking_number()
RETURNS text AS $$
BEGIN
  RETURN 'ZT' || LPAD(FLOOR(RANDOM() * 1000000)::text, 6, '0');
END;
$$ LANGUAGE plpgsql;

-- Function to set tracking number on order creation
CREATE OR REPLACE FUNCTION set_tracking_number()
RETURNS trigger AS $$
BEGIN
  IF NEW.tracking_number IS NULL THEN
    NEW.tracking_number := generate_tracking_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to set tracking number
DROP TRIGGER IF EXISTS set_order_tracking_number ON orders;
CREATE TRIGGER set_order_tracking_number
  BEFORE INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION set_tracking_number();

-- Function to auto-create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.user_profiles (id, full_name, phone, address, created_at, updated_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    '+880',
    '',
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', user_profiles.full_name),
    updated_at = now();
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert sample products
INSERT INTO products (name, description, price, image_url) 
SELECT * FROM (VALUES
  ('Professional Screwdriver Set', 'High-quality precision screwdriver kit with multiple sizes for automotive work. Includes Phillips, flathead, and Torx drivers.', 800, 'https://images.pexels.com/photos/162553/keys-workshop-mechanic-tools-162553.jpeg'),
  ('Adjustable Wrench Kit', 'Professional adjustable wrench set for various automotive applications. Durable chrome finish with comfortable grip.', 1200, 'https://images.pexels.com/photos/209235/pexels-photo-209235.jpeg'),
  ('Digital Tire Pressure Gauge', 'Accurate digital tire pressure measurement tool for optimal performance. Easy-to-read LCD display.', 500, 'https://images.pexels.com/photos/13861/IMG_3496.jpg'),
  ('Hydraulic Car Jack', 'Heavy-duty hydraulic jack for safe vehicle lifting. Professional grade with safety features.', 3500, 'https://images.pexels.com/photos/279906/pexels-photo-279906.jpeg'),
  ('Complete Socket Set', 'Comprehensive socket set with ratchet and extensions. Includes metric and standard sizes.', 1500, 'https://images.pexels.com/photos/209235/pexels-photo-209235.jpeg')
) AS v(name, description, price, image_url)
WHERE NOT EXISTS (SELECT 1 FROM products LIMIT 1);

-- Insert default admin user (password: Admin124)
INSERT INTO admin_users (email, password_hash) 
SELECT 'admin@zontropati.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'
WHERE NOT EXISTS (SELECT 1 FROM admin_users WHERE email = 'admin@zontropati.com');