// Global type declarations

interface Window {
  Razorpay: any;
}

declare namespace NodeJS {
  interface ProcessEnv {
    NEXT_PUBLIC_SUPABASE_URL: string;
    NEXT_PUBLIC_SUPABASE_ANON_KEY: string;
    NEXT_PUBLIC_RAZORPAY_KEY_ID: string;
    RAZORPAY_KEY_SECRET: string;
  }
}