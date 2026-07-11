import { getWebConfig } from '@/api';

export default async function Footer() {
  const webRes = await getWebConfig();
  const web = webRes?.data?.value || {};
  const footerText = String(web.footer || '').trim();
  const footerColumns = footerText
    .split(/\n\s*\n/)
    .map((column) => column.split(/\n/).map((line) => line.trim()).filter(Boolean))
    .filter((column) => column.length > 0);

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        {footerColumns.length > 0 && (
          <div className="site-footer-columns" data-columns={footerColumns.length}>
            {footerColumns.map((column, columnIndex) => (
              <div key={columnIndex} className="site-footer-column">
                {column.map((line, lineIndex) => <p key={`${columnIndex}-${lineIndex}`}>{line}</p>)}
              </div>
            ))}
          </div>
        )}
        <p className="site-footer-copy">&copy; {new Date().getFullYear()} {web.title || 'Blog'}</p>
      </div>
    </footer>
  );
}
