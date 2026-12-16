// Hiển thị nội dung Markdown AN TOÀN.
// react-markdown dựng thành phần React, KHÔNG dùng dangerouslySetInnerHTML.
// skipHtml: bỏ qua mọi thẻ HTML viết lẫn trong bài (ví dụ <script>).
// Không cài thêm plugin "rehype-raw" vì nó sẽ cho phép HTML thô chạy lại.
import ReactMarkdown from "react-markdown";

// userContent: nội dung người dùng viết (forum) => không hiện ảnh từ web ngoài,
// vì ảnh lạ có thể dùng để theo dõi người đọc.
export function Markdown({ children, userContent = false }: { children: string; userContent?: boolean }) {
  return (
    <ReactMarkdown
      skipHtml
      disallowedElements={userContent ? ["img"] : undefined}
      unwrapDisallowed
      components={{
        // Link trong trang (/posts/..., /tools/...): mở ngay tại tab này.
        // "//x" và "/\x" là link ra trang khác nên không tính là link trong trang.
        // Link ra ngoài: mở tab mới, không gửi thông tin trang gốc (noopener, noreferrer)
        a: ({ href, children }) =>
          href && /^\/(?![\/\\])/.test(href) ? (
            <a href={href}>{children}</a>
          ) : (
            <a href={href} target="_blank" rel="noopener noreferrer nofollow">
              {children}
            </a>
          ),
      }}
    >
      {children}
    </ReactMarkdown>
  );
}
