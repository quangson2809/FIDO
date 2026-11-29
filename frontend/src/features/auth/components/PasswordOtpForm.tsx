import { Label } from '../../../shared/ui/label';
import { Button } from '../../../shared/ui/button';
import { Input } from '../../../shared/ui/input';
import { useRef, useState, type FormEvent } from 'react';
import { securityService } from '../api/securityService';
import { getStorefrontErrorMessage } from '../../../services/http/storefrontError';

type Props = {
  email?: string | null;
  authenticated?: boolean;
  onComplete: () => void;
};

export function PasswordOtpForm({ email, authenticated = false, onComplete }: Props) {
  const [enteredEmail, setEnteredEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const pending = useRef(false);
  const targetEmail = (authenticated ? (email ?? '') : enteredEmail).trim();

  const sendOtp = async () => {
    if (pending.current || !targetEmail) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await securityService.sendOtp(targetEmail);
      setSentTo(targetEmail);
      setOtp('');
      setResetToken(null);
      setPassword('');
      setRepeat('');
      setMessage('Đã gửi mã OTP về email. Mã có hiệu lực trong 2 phút.');
    } catch (cause: unknown) {
      setError(getStorefrontErrorMessage(cause, 'Chưa gửi được mã OTP. Vui lòng thử lại.'));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current) return;
    if (sentTo !== targetEmail) {
      await sendOtp();
      return;
    }
    const verifyingOtp = !authenticated && !resetToken;
    if (!verifyingOtp && password !== repeat) {
      setError('Hai mật khẩu mới chưa khớp.');
      return;
    }
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      if (verifyingOtp) {
        const response = await securityService.verifyOtp(targetEmail, otp);
        setResetToken(response.reset_token);
        setOtp('');
        setMessage('Đã xác minh email. Vui lòng nhập mật khẩu mới.');
        return;
      }
      if (authenticated) await securityService.changePassword(otp, password, repeat);
      else if (resetToken) await securityService.reset(resetToken, password, repeat);
      setOtp('');
      setResetToken(null);
      setPassword('');
      setRepeat('');
      onComplete();
    } catch (cause: unknown) {
      setError(
        getStorefrontErrorMessage(
          cause,
          verifyingOtp
            ? 'Chưa xác minh được mã OTP. Vui lòng kiểm tra lại.'
            : 'Chưa đổi được mật khẩu. Vui lòng thử lại.',
        ),
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  if (authenticated && !targetEmail) {
    return <p>Hãy lưu email trong hồ sơ để nhận mã OTP đổi mật khẩu.</p>;
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <fieldset disabled={busy} className="space-y-4">
        {authenticated ? (
          <p>Mã xác nhận được gửi tới {targetEmail}.</p>
        ) : (
          <Label className="block">
            Email tài khoản
            <Input
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={enteredEmail}
              onChange={(event) => {
                setEnteredEmail(event.target.value);
                setSentTo(null);
                setOtp('');
                setResetToken(null);
                setPassword('');
                setRepeat('');
                setError(null);
                setMessage(null);
              }}
            />
          </Label>
        )}
        {sentTo === targetEmail ? (
          <>
            <Button type="button" variant="secondary" onClick={() => void sendOtp()}>
              Gửi lại mã OTP
            </Button>
            {(authenticated || !resetToken) && (
              <Label className="block">
                Mã OTP
                <Input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  pattern="[0-9]{6}"
                  minLength={6}
                  maxLength={6}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                />
              </Label>
            )}
            {authenticated || resetToken ? (
              <>
                <Label className="block">
                  Mật khẩu mới
                  <Input
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={128}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </Label>
                <Label className="block">
                  Nhập lại mật khẩu mới
                  <Input
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={128}
                    value={repeat}
                    onChange={(event) => setRepeat(event.target.value)}
                  />
                </Label>
                <p className="text-sm">
                  Mật khẩu từ 8 ký tự, tối đa 72 byte. Đổi thành công sẽ đăng xuất các phiên hiện
                  tại.
                </p>
                <Button variant="default" type="submit">
                  {busy ? 'Đang xử lý…' : authenticated ? 'Đổi mật khẩu' : 'Đặt mật khẩu mới'}
                </Button>
              </>
            ) : (
              <Button variant="default" type="submit">
                {busy ? 'Đang xác minh…' : 'Xác minh OTP'}
              </Button>
            )}
          </>
        ) : (
          <Button variant="default" type="submit">
            {busy ? 'Đang gửi…' : 'Gửi mã OTP'}
          </Button>
        )}
      </fieldset>
    </form>
  );
}
