-- Add project_name column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN project_name text DEFAULT 'مشروعي';
