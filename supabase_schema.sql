-- ENABLE EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- PROFILES TABLE
-- Stores extra user information linked to Supabase Auth
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  phone_number TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone." 
ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert their own profile." ON public.profiles;
CREATE POLICY "Users can insert their own profile." 
ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile." ON public.profiles;
CREATE POLICY "Users can update their own profile." 
ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- EMERGENCY MESH (CONTACTS) TABLE
-- Replaces MongoDB/Local Storage for trusted contacts
CREATE TABLE IF NOT EXISTS public.emergency_mesh (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  relationship TEXT,
  phone TEXT NOT NULL,
  email TEXT,
  is_emergency_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.emergency_mesh ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own mesh nodes." ON public.emergency_mesh;
CREATE POLICY "Users can view their own mesh nodes." 
ON public.emergency_mesh FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own mesh nodes." ON public.emergency_mesh;
CREATE POLICY "Users can insert their own mesh nodes." 
ON public.emergency_mesh FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own mesh nodes." ON public.emergency_mesh;
CREATE POLICY "Users can update their own mesh nodes." 
ON public.emergency_mesh FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own mesh nodes." ON public.emergency_mesh;
CREATE POLICY "Users can delete their own mesh nodes." 
ON public.emergency_mesh FOR DELETE USING (auth.uid() = user_id);

-- AUTOMATIC PROFILE CREATION ON SIGNUP
-- Function to create a profile entry when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (new.id, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- SAFETY REPORTS TABLE
-- Replaces MongoDB 'Report' model
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE SET NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('lighting', 'crowd', 'crime', 'other')),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Reports are viewable by everyone." ON public.reports;
CREATE POLICY "Reports are viewable by everyone." 
ON public.reports FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert reports." ON public.reports;
CREATE POLICY "Authenticated users can insert reports." 
ON public.reports FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- TRACKING LOGS TABLE
-- Replaces MongoDB 'TrackingLog' model for live tracking
CREATE TABLE IF NOT EXISTS public.tracking_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.tracking_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own tracking logs." ON public.tracking_logs;
CREATE POLICY "Users can view their own tracking logs." 
ON public.tracking_logs FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own tracking logs." ON public.tracking_logs;
CREATE POLICY "Users can insert their own tracking logs." 
ON public.tracking_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

