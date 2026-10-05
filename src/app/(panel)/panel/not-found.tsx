import Link from "next/link";

export default function PanelNotFound() {
  return (
    <section aria-labelledby="panel-bulunamadi">
      <h1 id="panel-bulunamadi" className="t-h2">Sayfa bulunamadı.</h1>
      <p className="t-lead mt-4 text-mute">Aradığınız sayfa yok ya da hesabınıza açık değil.</p>
      <Link href="/panel" className="btn btn-ghost btn-sm mt-6">Panele dön</Link>
    </section>
  );
}
