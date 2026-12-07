-- Create budget obligations table
CREATE TABLE public.budget_obligations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(user_id),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create cash flows table
CREATE TABLE public.cash_flows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(user_id),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  description TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  expected_date DATE NOT NULL,
  is_recurring BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create assets table
CREATE TABLE public.assets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(user_id),
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  value NUMERIC NOT NULL,
  purchase_date DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.budget_obligations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_flows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;

-- RLS policies for budget_obligations
CREATE POLICY "Users can view their own obligations" ON public.budget_obligations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own obligations" ON public.budget_obligations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own obligations" ON public.budget_obligations FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own obligations" ON public.budget_obligations FOR DELETE USING (auth.uid() = user_id);

-- RLS policies for cash_flows
CREATE POLICY "Users can view their own cash flows" ON public.cash_flows FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own cash flows" ON public.cash_flows FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own cash flows" ON public.cash_flows FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own cash flows" ON public.cash_flows FOR DELETE USING (auth.uid() = user_id);

-- RLS policies for assets
CREATE POLICY "Users can view their own assets" ON public.assets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own assets" ON public.assets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own assets" ON public.assets FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own assets" ON public.assets FOR DELETE USING (auth.uid() = user_id);
