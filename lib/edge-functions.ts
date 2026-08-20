export function edgeFunctionUrl(name: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  return `${base}/functions/v1/${name}`;
}
