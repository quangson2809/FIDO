import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Button } from '../ui/button';
export function SearchBar({
  label,
  value,
  onChange,
  count,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  count: number;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Label className="min-w-0 flex-1 space-y-1">
        <span className="block text-sm font-semibold">{label}</span>
        <Input
          variant="plain"
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full"
        />
      </Label>
      {value && (
        <Button type="button" onClick={() => onChange('')} variant="secondary">
          Xóa tìm kiếm
        </Button>
      )}
      <p role="status" className="py-3 text-sm text-[#606863]">
        {count} kết quả
      </p>
    </div>
  );
}
