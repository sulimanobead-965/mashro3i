-- Create profiles table for user information
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  username TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create policies for profiles
CREATE POLICY "Users can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (true);

CREATE POLICY "Users can update their own profile" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create function to handle new user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, username)
  VALUES (
    new.id, 
    COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1))
  );
  RETURN new;
END;
$$;

-- Create trigger for new users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update construction_costs table to link to users
ALTER TABLE public.construction_costs 
ADD COLUMN user_id UUID REFERENCES public.profiles(user_id) ON DELETE CASCADE;

-- Update existing costs RLS policies to be user-specific
DROP POLICY IF EXISTS "يمكن للجميع إضافة تكاليف" ON public.construction_costs;
DROP POLICY IF EXISTS "يمكن للجميع تعديل التكاليف" ON public.construction_costs;
DROP POLICY IF EXISTS "يمكن للجميع حذف التكاليف" ON public.construction_costs;
DROP POLICY IF EXISTS "يمكن للجميع مشاهدة التكاليف" ON public.construction_costs;

CREATE POLICY "Users can view their own costs" 
ON public.construction_costs 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own costs" 
ON public.construction_costs 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own costs" 
ON public.construction_costs 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own costs" 
ON public.construction_costs 
FOR DELETE 
USING (auth.uid() = user_id);
