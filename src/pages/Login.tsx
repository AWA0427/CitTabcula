import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { AuthCard } from '../components/AuthCard';

export function Login() {
  return (
    <div className="min-h-screen">
      <header className="glass sticky top-0 z-40" style={{ borderRadius: 0, borderLeft: 0, borderRight: 0, borderTop: 0 }}>
        <div className="container-wide flex h-16 items-center justify-between">
          <Logo />
          <Link to="/" className="btn btn-quiet btn-sm">
            返回首页
          </Link>
        </div>
      </header>

      <main className="container-wide grid min-h-[calc(100vh-64px)] items-center gap-10 py-10 lg:grid-cols-2">
        <section className="max-w-lg">
          <div className="kicker">账号</div>
          <h1 className="display-lg mt-4">登录 / 注册</h1>
        </section>

        <AuthCard className="fade-up mx-auto" />
      </main>
    </div>
  );
}
