import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { z } from "zod";
import logo from "@/assets/mashro3i-logo.png";

const signUpSchema = z.object({
  username: z.string().min(3, "اسم المستخدم يجب أن يكون 3 أحرف على الأقل").max(20, "اسم المستخدم يجب أن يكون أقل من 20 حرف"),
  phone: z.string()
    .min(8, "رقم الهاتف يجب أن يكون 8 أرقام على الأقل")
    .max(15, "رقم الهاتف يجب أن يكون أقل من 15 رقم")
    .regex(/^[0-9+]+$/, "رقم الهاتف يجب أن يحتوي على أرقام فقط"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});

const signInSchema = z.object({
  phone: z.string().min(1, "رقم الهاتف مطلوب"),
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

const Auth = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  // Sign up form
  const [signUpForm, setSignUpForm] = useState({
    username: "",
    phone: "",
    password: "",
  });

  // Sign in form
  const [signInForm, setSignInForm] = useState({
    phone: "",
    password: "",
  });

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validated = signUpSchema.parse(signUpForm);
      setLoading(true);

      // Convert phone to email format for Supabase
      const emailFormat = `${validated.phone}@phone.local`;

      const { error } = await supabase.auth.signUp({
        email: emailFormat,
        password: validated.password,
        options: {
          data: {
            username: validated.username,
            phone: validated.phone,
          },
          emailRedirectTo: `${window.location.origin}/`,
        },
      });

      if (error) {
        if (error.message.includes("already registered")) {
          toast.error("رقم الهاتف مسجل بالفعل");
        } else {
          toast.error(error.message);
        }
        return;
      }

      toast.success("تم إنشاء الحساب بنجاح! يمكنك تسجيل الدخول الآن");
      setSignUpForm({ username: "", phone: "", password: "" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validated = signInSchema.parse(signInForm);
      setLoading(true);

      // Convert phone to email format for Supabase
      const emailFormat = `${validated.phone}@phone.local`;

      const { error } = await supabase.auth.signInWithPassword({
        email: emailFormat,
        password: validated.password,
      });

      if (error) {
        if (error.message.includes("Invalid login credentials")) {
          toast.error("رقم الهاتف أو كلمة المرور غير صحيحة");
        } else {
          toast.error(error.message);
        }
        return;
      }

      toast.success("تم تسجيل الدخول بنجاح!");
      navigate("/");
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      }
    } finally {
      setLoading(false);
    }
  };

  const fieldClass =
    "h-14 rounded-full border-0 bg-white/85 text-center text-base text-[#3B2C20] placeholder:text-[#A8957F] shadow-[inset_0_1px_2px_rgba(80,50,20,0.05)] ring-1 ring-[#E9D9C3] focus-visible:ring-2 focus-visible:ring-[#F0B52A] focus-visible:ring-offset-0";
  const buttonClass =
    "h-14 w-full rounded-full bg-[#F2AE1C] text-base font-medium text-[#3B2A14] shadow-lg shadow-[#E0A020]/30 hover:bg-[#E8A20E]";

  return (
    <div className="relative min-h-[100dvh] flex items-center justify-center p-6 pt-safe pb-safe bg-[#FAF5EC] overflow-hidden" dir="rtl">
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${import.meta.env.BASE_URL}cover.jpg)`,
          backgroundSize: "cover",
          backgroundPosition: "65% center",
          filter: "sepia(0.35) saturate(0.8)",
        }}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-[#FAF5EC]/[0.86]" />
      <div
        className="relative w-full max-w-sm rounded-[2rem] border border-white/80 px-7 py-10 shadow-[0_20px_60px_rgba(90,60,20,0.10)]"
        style={{ backgroundColor: "rgba(253,249,243,0.74)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)" }}
      >
        <img src={logo} alt="MASHRO3I" className="h-44 w-auto mx-auto mb-8 drop-shadow-[0_10px_24px_rgba(180,120,30,0.18)]" />

        <Tabs defaultValue="signin" className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-12 rounded-full bg-[#3B2A14]/[0.05] p-1 mb-6">
            <TabsTrigger value="signin" className="rounded-full text-base text-[#8A7660] data-[state=active]:bg-white data-[state=active]:text-[#3B2C20] data-[state=active]:shadow-sm">تسجيل الدخول</TabsTrigger>
            <TabsTrigger value="signup" className="rounded-full text-base text-[#8A7660] data-[state=active]:bg-white data-[state=active]:text-[#3B2C20] data-[state=active]:shadow-sm">إنشاء حساب</TabsTrigger>
          </TabsList>

          <TabsContent value="signin">
            <form onSubmit={handleSignIn} className="space-y-4">
              <Input
                id="signin-phone"
                type="tel"
                inputMode="tel"
                aria-label="رقم الهاتف"
                value={signInForm.phone}
                onChange={(e) => setSignInForm({ ...signInForm, phone: e.target.value })}
                placeholder="رقم الهاتف"
                required
                className={fieldClass}
              />
              <Input
                id="signin-password"
                type="password"
                aria-label="كلمة المرور"
                value={signInForm.password}
                onChange={(e) => setSignInForm({ ...signInForm, password: e.target.value })}
                placeholder="كلمة المرور"
                required
                className={fieldClass}
              />
              <Button type="submit" className={buttonClass} disabled={loading}>
                {loading ? "جاري الدخول..." : "دخول"}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form onSubmit={handleSignUp} className="space-y-4">
              <Input
                id="signup-username"
                type="text"
                aria-label="اسم المستخدم"
                value={signUpForm.username}
                onChange={(e) => setSignUpForm({ ...signUpForm, username: e.target.value })}
                placeholder="اسم المستخدم"
                required
                className={fieldClass}
              />
              <Input
                id="signup-phone"
                type="tel"
                inputMode="tel"
                aria-label="رقم الهاتف"
                value={signUpForm.phone}
                onChange={(e) => setSignUpForm({ ...signUpForm, phone: e.target.value })}
                placeholder="رقم الهاتف"
                required
                className={fieldClass}
              />
              <Input
                id="signup-password"
                type="password"
                aria-label="كلمة المرور"
                value={signUpForm.password}
                onChange={(e) => setSignUpForm({ ...signUpForm, password: e.target.value })}
                placeholder="كلمة المرور (6 خانات على الأقل)"
                required
                className={fieldClass}
              />
              <Button type="submit" className={buttonClass} disabled={loading}>
                {loading ? "جاري إنشاء الحساب..." : "إنشاء حساب"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Auth;
