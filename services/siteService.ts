// Analiz edilen web sitesinin metnini PPG toolbox sunucusundan alır.
// Sayfa sunucuda okunur (tarayıcıdan başka siteye CORS ile gidilemez);
// uç toolbox oturumu ister ve yalnız herkese açık adreslere izin verir.
export interface SiteSayfasi {
  url: string;
  metin: string;
}

export const fetchSiteText = async (url: string): Promise<SiteSayfasi[]> => {
  const res = await fetch(`/toolbox/auth/site-metni?url=${encodeURIComponent(url)}`, { credentials: 'include' });
  if (!res.ok) throw new Error(`site-metni ${res.status}`);
  const data: unknown = await res.json();
  const sayfalar = (data as { sayfalar?: unknown }).sayfalar;
  if (!Array.isArray(sayfalar)) return [];
  return sayfalar.filter(
    (s): s is SiteSayfasi => !!s && typeof (s as SiteSayfasi).url === 'string' && typeof (s as SiteSayfasi).metin === 'string',
  );
};
