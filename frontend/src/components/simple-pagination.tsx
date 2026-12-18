export function SimplePagination({
  page,
  count,
  onChange,
}: {
  page: number;
  count: number;
  onChange: (n: number) => void;
}) {
  return count <= 1 ? null : (
    <div className="row pager">
      <button
        className="light"
        disabled={!page}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      {page + 1} / {count}
      <button disabled={page + 1 >= count} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </div>
  );
}
