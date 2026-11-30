import { createClient } from '@supabase/supabase-js';

// As chaves vêm de variáveis de ambiente (arquivo .env na raiz do projeto).
// NUNCA coloque a chave "service_role" no frontend — apenas a "anon public".
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

function criarQueryStub() {
  const errMsg = { message: 'Supabase não configurado (.env ausente).' };
  const resultado = { data: null, error: errMsg, count: 0 };
  const promise = Promise.resolve(resultado);

  const builder = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'then' || prop === 'catch' || prop === 'finally') {
          return promise[prop].bind(promise);
        }
        return () => builder;
      },
    }
  );
  return builder;
}

function criarSupabaseStub() {
  const errEnv = { message: 'Supabase não configurado (.env ausente).' };
  return {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signInWithPassword: async () => ({ data: { user: null, session: null }, error: errEnv }),
      signUp: async () => ({ data: { user: null, session: null }, error: errEnv }),
      signOut: async () => ({ error: null }),
      updateUser: async () => ({ data: { user: null }, error: errEnv }),
      resetPasswordForEmail: async () => ({ data: null, error: errEnv }),
    },
    from: () => criarQueryStub(),
    rpc: async () => ({ data: null, error: errEnv }),
  };
}

if (!isSupabaseConfigured) {
  console.warn(
    '[Supabase] Variáveis de ambiente ausentes. Verifique o arquivo .env ' +
    '(VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY). Rodando em modo offline/local.'
  );
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : criarSupabaseStub();
