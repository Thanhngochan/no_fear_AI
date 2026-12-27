// Những hàm mà thanh bên Google Docs dùng chung với web. "npm run build:addon" gói file này vào Sidebar.html,
// vì Apps Script không đọc được TypeScript và thanh bên phải chạy được mà không gọi về server.
export { matchCitations, explainIssue } from "./citations";
export { isProse, onlyReferences } from "./only-references";
