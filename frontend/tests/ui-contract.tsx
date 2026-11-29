import { useRef, useState, type FormEvent } from 'react';
import { Button } from '../src/shared/ui/button';
import { Input } from '../src/shared/ui/input';
import { Textarea } from '../src/shared/ui/textarea';
import { NativeSelect } from '../src/shared/ui/native-select';
import { Checkbox } from '../src/shared/ui/checkbox';
import { Label } from '../src/shared/ui/label';
import { Dialog } from '../src/shared/ui/dialog';
import { Card } from '../src/shared/ui/card';
import { Badge } from '../src/shared/ui/badge';
import '../src/shared/styles/index.css';
import '../src/shared/styles/admin.css';

export function ContractForm({ theme }: { theme: 'admin' | 'storefront' }) {
  const [name, setName] = useState('');
  const [choice, setChoice] = useState('one');
  const [checked, setChecked] = useState(false);
  const [submitted, setSubmitted] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(`${name}/${choice}/${checked}`);
  };
  return (
    <Card asChild>
      <section aria-label={theme} className={theme === 'admin' ? 'admin-ui' : 'storefront'}>
        <h1>{theme}</h1>
        <form onSubmit={submit}>
          <Label htmlFor={`${theme}-name`}>Tên</Label>
          <Input
            id={`${theme}-name`}
            ref={input}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Label htmlFor={`${theme}-choice`}>Lựa chọn</Label>
          <NativeSelect
            id={`${theme}-choice`}
            value={choice}
            onChange={(event) => setChoice(event.target.value)}
          >
            <option value="one">Một</option>
            <option value="two">Hai</option>
          </NativeSelect>
          <Label>
            <Checkbox checked={checked} onChange={(event) => setChecked(event.target.checked)} />
            Đồng ý
          </Label>
          <Label>
            Ghi chú
            <Textarea name="notes" />
          </Label>
          <Button>Gửi</Button>
          <Button type="button" variant="secondary" disabled>
            Vô hiệu hóa
          </Button>
          <Button type="button" variant="secondary" onClick={() => input.current?.focus()}>
            Focus tên
          </Button>
          <Button asChild variant="link">
            <a href="#destination">Liên kết</a>
          </Button>
        </form>
        <output aria-label="Kết quả">{submitted}</output>
        <Badge tone="pending">Nhãn giao diện</Badge>
        <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
          Mở hộp thoại
        </Button>
        {open && (
          <Dialog
            aria-label="Hộp thoại thử nghiệm"
            tabIndex={-1}
            className="storefront-dialog"
            lockScroll
            trapFocus
            closeOnBackdrop
            busy={busy}
            onOpenChange={setOpen}
          >
            <Label>
              Trong hộp thoại
              <Input />
            </Label>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setBusy((current) => !current)}
            >
              {busy ? 'Hết bận' : 'Đánh dấu bận'}
            </Button>
            <Button type="button" disabled={busy} onClick={() => setOpen(false)}>
              Đóng
            </Button>
          </Dialog>
        )}
      </section>
    </Card>
  );
}
