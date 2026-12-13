// Hình minh hoạ kệ sách ở đầu trang chủ (SVG vẽ tay, không cần file ảnh).
export function Shelf() {
  return (
    <svg viewBox="0 0 420 300" role="img" aria-label="Illustration of a book shelf with a padlock">
      <rect x="20" y="250" width="380" height="16" rx="4" fill="#0f1f8a"/>
      <rect x="20" y="246" width="380" height="5" fill="#5a73ff"/>
      <g><rect x="60" y="90" width="58" height="160" rx="6" fill="#ff7a1a"/><rect x="60" y="90" width="8" height="160" fill="#ffb27a"/>
       <rect x="74" y="120" width="32" height="6" rx="3" fill="#fff" opacity=".8"/><rect x="74" y="134" width="22" height="6" rx="3" fill="#fff" opacity=".6"/></g>
      <g><rect x="128" y="60" width="50" height="190" rx="6" fill="#e7ecff"/><rect x="128" y="60" width="8" height="190" fill="#fff"/>
       <circle cx="155" cy="110" r="12" fill="#2340e0"/><circle cx="155" cy="110" r="5" fill="#e7ecff"/></g>
      <g transform="rotate(14 230 250)"><rect x="200" y="80" width="56" height="170" rx="6" fill="#151826"/><rect x="200" y="80" width="8" height="170" fill="#3a3f5c"/>
       <rect x="214" y="110" width="30" height="6" rx="3" fill="#f4d03f"/></g>
      <g><rect x="300" y="170" width="74" height="78" rx="12" fill="#f4d03f"/><rect x="300" y="170" width="74" height="12" rx="6" fill="#ffe680"/>
       <path d="M314 170v-22a23 23 0 0 1 46 0v22" fill="none" stroke="#e7ecff" strokeWidth="10"/>
       <circle cx="337" cy="205" r="9" fill="#151826"/><rect x="333" y="208" width="8" height="20" rx="3" fill="#151826"/></g>
      <circle cx="370" cy="60" r="6" fill="#ff7a1a"/><circle cx="40" cy="40" r="4" fill="#e7ecff"/><circle cx="260" cy="30" r="3" fill="#e7ecff"/>
     </svg>
  );
}
