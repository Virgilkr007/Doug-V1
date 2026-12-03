import AuthForm from "./auth-form";

export default async function AuthPage({ searchParams }) {
  const params = await searchParams;
  return <AuthForm initialMode={params?.mode === "signin" ? "signin" : "signup"}/>;
}

