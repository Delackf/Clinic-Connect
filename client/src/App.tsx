import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/Sidebar";

import Auth from "@/pages/Auth";
import Dashboard from "@/pages/Dashboard";
import PatientsList from "@/pages/PatientsList";
import PatientDetails from "@/pages/PatientDetails";
import Validations from "@/pages/Validations";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();

  if (isLoading) return <div className="flex h-screen items-center justify-center">Chargement...</div>;
  if (!user) return <Redirect to="/auth" />;

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="container mx-auto max-w-7xl p-4 md:p-8">
          <Component />
        </div>
      </main>
    </div>
  );
}

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <div className="flex h-screen items-center justify-center">Chargement...</div>;

  return (
    <Switch>
      <Route path="/auth">
        {user ? <Redirect to="/" /> : <Auth />}
      </Route>
      
      <Route path="/">
        <ProtectedRoute component={Dashboard} />
      </Route>
      
      <Route path="/patients">
        <ProtectedRoute component={PatientsList} />
      </Route>
      
      <Route path="/patients/:id">
        <ProtectedRoute component={PatientDetails} />
      </Route>
      
      <Route path="/visits">
        <ProtectedRoute component={PatientsList} /> {/* Reuse patient list as entry point for visits for now */}
      </Route>

      <Route path="/validations">
        <ProtectedRoute component={Validations} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
