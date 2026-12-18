const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const API = API_URL.endsWith('/api') ? API_URL : `${API_URL}/api`;
export async function api(path, options={}) {
  const isAdminPath = path.startsWith('/admin') || path === '/tickets/validate';
  const token = isAdminPath
    ? localStorage.getItem('grambus_admin_token')
    : localStorage.getItem('grambus_user_token');
  const headers={'Content-Type':'application/json',...(options.headers||{})};
  if(token) headers.Authorization=`Bearer ${token}`;
  const res=await fetch(`${API}${path}`,{...options,headers});
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
