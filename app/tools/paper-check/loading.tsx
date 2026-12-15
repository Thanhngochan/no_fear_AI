// Hiện trong lúc chờ Crossref và OpenAlex trả lời
export default function Loading() {
  return (
    <div className="band wide pc">
      <h1 className="ft">Paper Check</h1>
      <div className="empty" role="status">
        Checking the paper against Crossref, Retraction Watch and OpenAlex…
      </div>
    </div>
  );
}
