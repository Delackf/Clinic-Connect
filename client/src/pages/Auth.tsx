import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Building2, ShieldCheck, Stethoscope } from "lucide-react";

const loginSchema = z.object({
  username: z.string().min(1, "L'identifiant est requis"),
  password: z.string().min(1, "Le mot de passe est requis"),
});

import logoImg from "@assets/1768491192118_1768491349744.jpg";
import hospitalImg from "@assets/a84ad72cea043371a8f47b44d388a515_1773367569311.jpg";

export default function Auth() {
  const { login, isLoggingIn } = useAuth();
  
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = (data: z.infer<typeof loginSchema>) => {
    login(data);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden">
      {/* Blurred hospital background */}
      <div className="absolute inset-0 z-0">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${hospitalImg})`,
          }}
        />
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      </div>

      {/* Two-column layout */}
      <div className="w-full max-w-4xl mx-4 relative z-10 flex rounded-3xl overflow-hidden shadow-2xl h-[600px]">
        {/* Left panel - illustration */}
        <div className="w-1/3 bg-gradient-to-br from-blue-400 to-blue-600 flex flex-col items-center justify-center p-8 text-white">
          <div className="mb-8">
            <Stethoscope className="w-24 h-24" />
          </div>
          <p className="text-center text-lg font-light leading-relaxed">
            Nous au Centre Médical Militaire sommes toujours entièrement concentrés sur votre santé.
          </p>
        </div>

        {/* Right panel - form */}
        <div className="w-2/3 bg-white p-12 flex flex-col justify-center">
          <div className="space-y-8">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold text-black">Connexion</h1>
              <p className="text-gray-600">Accédez à votre compte</p>
            </div>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-black font-medium">Identifiant</FormLabel>
                    <FormControl>
                      <Input placeholder="medecin.chef" {...field} className="h-11 bg-gray-50 border border-gray-300 focus:border-primary focus:ring-primary/10" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-black font-medium">Mot de passe</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} className="h-11 bg-gray-50 border border-gray-300 focus:border-primary focus:ring-primary/10" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button 
                type="submit" 
                className="w-full h-11 text-base font-semibold shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all" 
                disabled={isLoggingIn}
              >
                {isLoggingIn ? "Connexion..." : (
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    Se connecter
                  </span>
                )}
              </Button>
              </form>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
}
