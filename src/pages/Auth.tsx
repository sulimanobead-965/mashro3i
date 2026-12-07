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

  return (
    <div className="min-h-screen flex items-center justify-center p-4" dir="rtl" style={{
      background: `linear-gradient(135deg, rgba(248,249,255,0.45) 0%, rgba(232,237,255,0.2) 50%, rgba(107,127,227,0.45) 100%), url(${import.meta.env.BASE_URL}cover.jpg) 65% center / cover no-repeat, #e8edff`,
    }}>
      <Card className="w-full max-w-md shadow-2xl border-0" style={{ backgroundColor: "white" }}>
        <CardHeader className="text-center pb-2">
          <img src={logo} alt="MASHRO3I" className="h-48 mx-auto mb-2" />
          <CardDescription style={{ color: "#6B7FE3" }}>نظام إدارة المشاريع والتكاليف</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2" style={{ backgroundColor: "#eef0ff" }}>
              <TabsTrigger value="signin" className="data-[state=active]:text-white" style={{ color: "#6B7FE3" }} data-state-active-bg="#6B7FE3">تسجيل الدخول</TabsTrigger>
              <TabsTrigger value="signup" className="data-[state=active]:text-white" style={{ color: "#6B7FE3" }}>إنشاء حساب</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signin-phone" style={{ color: "#5a6bd6" }}>رقم الهاتف</Label>
                  <Input
                    id="signin-phone"
                    type="text"
                    value={signInForm.phone}
                    onChange={(e) => setSignInForm({ ...signInForm, phone: e.target.value })}
                    placeholder="+96512345678"
                    required
                    dir="ltr"
                    className="focus:ring-2"
                    style={{ backgroundColor: "#f8f9ff", color: "#333", borderColor: "#c5ccf7" }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signin-password" style={{ color: "#5a6bd6" }}>كلمة المرور</Label>
                  <Input
                    id="signin-password"
                    type="password"
                    value={signInForm.password}
                    onChange={(e) => setSignInForm({ ...signInForm, password: e.target.value })}
                    placeholder="••••••"
                    required
                    dir="ltr"
                    className="focus:ring-2"
                    style={{ backgroundColor: "#f8f9ff", color: "#333", borderColor: "#c5ccf7" }}
                  />
                </div>
                <Button type="submit" className="w-full text-white hover:opacity-90" disabled={loading} style={{ backgroundColor: "#6B7FE3" }}>
                  {loading ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-username" style={{ color: "#5a6bd6" }}>اسم المستخدم</Label>
                  <Input
                    id="signup-username"
                    type="text"
                    value={signUpForm.username}
                    onChange={(e) => setSignUpForm({ ...signUpForm, username: e.target.value })}
                    placeholder="اسم المستخدم"
                    required
                    dir="rtl"
                    className="focus:ring-2"
                    style={{ backgroundColor: "#f8f9ff", color: "#333", borderColor: "#c5ccf7" }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-phone" style={{ color: "#5a6bd6" }}>رقم الهاتف</Label>
                  <Input
                    id="signup-phone"
                    type="text"
                    value={signUpForm.phone}
                    onChange={(e) => setSignUpForm({ ...signUpForm, phone: e.target.value })}
                    placeholder="+96512345678"
                    required
                    dir="ltr"
                    className="focus:ring-2"
                    style={{ backgroundColor: "#f8f9ff", color: "#333", borderColor: "#c5ccf7" }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password" style={{ color: "#5a6bd6" }}>كلمة المرور</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    value={signUpForm.password}
                    onChange={(e) => setSignUpForm({ ...signUpForm, password: e.target.value })}
                    placeholder="••••••"
                    required
                    dir="ltr"
                    className="focus:ring-2"
                    style={{ backgroundColor: "#f8f9ff", color: "#333", borderColor: "#c5ccf7" }}
                  />
                </div>
                <Button type="submit" className="w-full text-white hover:opacity-90" disabled={loading} style={{ backgroundColor: "#6B7FE3" }}>
                  {loading ? "جاري إنشاء الحساب..." : "إنشاء حساب جديد"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
