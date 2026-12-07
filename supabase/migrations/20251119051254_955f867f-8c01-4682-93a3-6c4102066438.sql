-- Add phone column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN phone TEXT UNIQUE;

-- Update the trigger function to handle phone
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, username, phone)
  VALUES (
    new.id, 
    COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'phone'
  );
  RETURN new;
END;
$$;
