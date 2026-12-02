import { Button } from '../../../shared/ui/button';
import { useNavigate } from 'react-router-dom';
import { useAuthSession } from '../session/useAuthSession';

export function LogoutButton({
  admin = false,
  beforeLogout,
  className = '',
}: {
  admin?: boolean;
  beforeLogout?: () => boolean;
  className?: string;
}) {
  const { isAuthenticated, logout } = useAuthSession();
  const navigate = useNavigate();
  if (!isAuthenticated) return null;
  return (
    <Button
      variant="secondary"
      type="button"
      className={`shrink-0 ${className}`}
      onClick={() => {
        if (beforeLogout && !beforeLogout()) return;
        logout();
        navigate(admin ? '/admin/login' : '/login', { replace: true });
      }}
    >
      Đăng xuất
    </Button>
  );
}
