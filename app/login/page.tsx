import { AuthCard } from "@/components/AuthCard";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <AuthCard title="Log in" subtitle="Students, employers, and CSO staff sign in here.">
      <LoginForm />
    </AuthCard>
  );
}
