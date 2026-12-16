/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  /** Owner UUID stamped on created rows. An identifier, not a credential. */
  readonly VITE_FCC_OWNER_ID: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
