/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CASHFREE_ENV: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
