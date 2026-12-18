<?php

// Public values only. The publishable key is safe in the browser because
// Row Level Security decides what each visitor may read.
return [
    'url' => env('NEXT_PUBLIC_SUPABASE_URL'),
    'publishable_key' => env('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'),
];
