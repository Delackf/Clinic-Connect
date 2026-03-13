import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, ShieldCheck, Stethoscope, Plus } from "lucide-react";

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

      <Card className="w-full max-w-md mx-4 relative z-10 shadow-2xl border-none bg-white/10 backdrop-blur-xl border border-white/20 overflow-visible">
        <CardHeader className="space-y-4 text-center pb-8 pt-16 relative">
          {/* Stethoscope - left side, partially outside */}
          <div className="absolute -left-16 top-8 text-primary opacity-70">
            <Stethoscope className="w-32 h-32 drop-shadow-lg" />
          </div>
          
          {/* Red Cross - right side, partially outside */}
          <div className="absolute -right-12 top-12 text-red-600 opacity-75">
            <Plus className="w-24 h-24 drop-shadow-lg font-bold" strokeWidth={3} />
          </div>
          
          {/* Logo in center */}
          <div className="mx-auto w-24 h-24 bg-white rounded-2xl flex items-center justify-center shadow-lg shadow-primary/10 p-1 relative z-20">
            <img src={logoImg} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight text-black font-display">
              Centre Médical Militaire
            </CardTitle>
            <CardDescription className="text-base text-black">
              Connectez-vous pour accéder au système
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-8 pb-10">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-black font-medium">Identifiant</FormLabel>
                    <FormControl>
                      <Input placeholder="medecin.chef" {...field} className="h-11 bg-white/40 border-white/30 focus:border-primary focus:ring-primary/10" />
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
                      <Input type="password" placeholder="••••••••" {...field} className="h-11 bg-white/40 border-white/30 focus:border-primary focus:ring-primary/10" />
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
        </CardContent>
      </Card>
      
      <div className="absolute bottom-6 text-center w-full text-xs text-black">
        Système de gestion sécurisé • Accès réservé au personnel autorisé
      </div>
    </div>
  );
}
