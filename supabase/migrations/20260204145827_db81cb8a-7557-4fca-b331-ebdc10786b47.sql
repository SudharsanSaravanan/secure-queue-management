-- Create offices table for dynamic office management
CREATE TABLE public.offices (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.offices ENABLE ROW LEVEL SECURITY;

-- Everyone can view active offices
CREATE POLICY "Anyone can view active offices"
ON public.offices
FOR SELECT
USING (is_active = true);

-- Admins can manage offices
CREATE POLICY "Admins can insert offices"
ON public.offices
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update offices"
ON public.offices
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete offices"
ON public.offices
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Seed default offices
INSERT INTO public.offices (name, code, description) VALUES
  ('HOD Room', 'hod_room', 'Head of Department Office'),
  ('Admin Office', 'admin_office', 'Administrative Office'),
  ('Lab In-Charge', 'lab_incharge', 'Laboratory In-Charge Office');

-- Update queue_tokens to use text for office_type instead of enum
-- First, create new column
ALTER TABLE public.queue_tokens ADD COLUMN office_code text;

-- Copy data from office_type to office_code
UPDATE public.queue_tokens SET office_code = office_type::text;

-- Make office_code required
ALTER TABLE public.queue_tokens ALTER COLUMN office_code SET NOT NULL;

-- Drop the old enum column
ALTER TABLE public.queue_tokens DROP COLUMN office_type;

-- Add public key storage for signature verification
ALTER TABLE public.queue_tokens ADD COLUMN public_key_jwk jsonb;