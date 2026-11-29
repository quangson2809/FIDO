import { Button } from '../shared/ui/button';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PasswordOtpForm } from '../features/auth/components/PasswordOtpForm';
import { setApiAccessToken } from '../services/http/apiClient';

export function AccountRecoveryScreen() {
  const [done, setDone] = useState(false);

  return (
    <section
      aria-labelledby="account-recovery-title"
      className="mx-auto max-w-xl space-y-5 px-4 py-12"
    >
      <h1 id="account-recovery-title" className="font-serif text-3xl">
        Lấy lại mật khẩu
      </h1>
      {done ? (
        <p role="status">Đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới.</p>
      ) : (
        <PasswordOtpForm
          onComplete={() => {
            setApiAccessToken(null);
            setDone(true);
          }}
        />
      )}
      <Button asChild variant="secondary">
        <Link to="/login">Quay lại đăng nhập</Link>
      </Button>
    </section>
  );
}
