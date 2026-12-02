export function BrandLogo({ stacked = false }: { stacked?: boolean }) {
  return (
    <div className={`flex items-center gap-3 ${stacked ? 'flex-col' : ''}`}>
      <img
        src={`${import.meta.env.BASE_URL}mawarid-symbol.svg`}
        alt=""
        className={`rounded-xl bg-slate-100 p-1.5 ${stacked ? 'size-16' : 'size-10'}`}
      />
      <span className={`font-extrabold text-white ${stacked ? 'text-2xl' : 'text-lg'}`}>موارد</span>
    </div>
  );
}
