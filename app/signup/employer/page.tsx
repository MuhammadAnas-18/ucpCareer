import { AuthCard } from "@/components/AuthCard";
import { EmployerSignupForm } from "./EmployerSignupForm";

export default function EmployerSignupPage() {
  return (
    <AuthCard
      title="Employer sign-up"
      subtitle="Your account needs admin approval before you can post jobs."
    >
      <EmployerSignupForm />
    </AuthCard>
  );
}
