import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Building, Plus, Edit, Trash2, RefreshCw } from "lucide-react";

interface Office {
  id: string;
  name: string;
  code: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export default function OfficeManagement() {
  const { user } = useAuth();
  const [offices, setOffices] = useState<Office[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingOffice, setEditingOffice] = useState<Office | null>(null);
  
  // Form state
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");

  const fetchOffices = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("offices")
        .select("*")
        .order("created_at", { ascending: true });

      if (error) throw error;
      setOffices(data || []);
    } catch (error: any) {
      console.error("Error fetching offices:", error);
      toast.error("Failed to load offices");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOffices();
  }, []);

  const resetForm = () => {
    setName("");
    setCode("");
    setDescription("");
    setEditingOffice(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (office: Office) => {
    setEditingOffice(office);
    setName(office.name);
    setCode(office.code);
    setDescription(office.description || "");
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!name.trim() || !code.trim()) {
      toast.error("Name and code are required");
      return;
    }

    // Generate code from name if not provided
    const officeCode = code.trim().toLowerCase().replace(/\s+/g, "_");

    try {
      if (editingOffice) {
        // Update existing office
        const { error } = await supabase
          .from("offices")
          .update({
            name: name.trim(),
            code: officeCode,
            description: description.trim() || null,
          })
          .eq("id", editingOffice.id);

        if (error) throw error;
        toast.success("Office updated successfully");
      } else {
        // Create new office
        const { error } = await supabase
          .from("offices")
          .insert({
            name: name.trim(),
            code: officeCode,
            description: description.trim() || null,
            created_by: user?.id,
          });

        if (error) throw error;
        toast.success("Office created successfully");
      }

      setIsDialogOpen(false);
      resetForm();
      fetchOffices();
    } catch (error: any) {
      console.error("Error saving office:", error);
      toast.error(error.message || "Failed to save office");
    }
  };

  const toggleOfficeStatus = async (office: Office) => {
    try {
      const { error } = await supabase
        .from("offices")
        .update({ is_active: !office.is_active })
        .eq("id", office.id);

      if (error) throw error;
      toast.success(`Office ${office.is_active ? "deactivated" : "activated"}`);
      fetchOffices();
    } catch (error: any) {
      toast.error("Failed to update office status");
    }
  };

  const deleteOffice = async (office: Office) => {
    if (!confirm(`Are you sure you want to delete "${office.name}"?`)) return;

    try {
      const { error } = await supabase
        .from("offices")
        .delete()
        .eq("id", office.id);

      if (error) throw error;
      toast.success("Office deleted successfully");
      fetchOffices();
    } catch (error: any) {
      toast.error("Failed to delete office");
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center text-muted-foreground">
            <RefreshCw className="h-5 w-5 animate-spin mr-2" />
            Loading offices...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            Office Management
          </CardTitle>
          <CardDescription>
            Create and manage college offices for token requests
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchOffices}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={openCreateDialog}>
                <Plus className="h-4 w-4 mr-2" />
                Add Office
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingOffice ? "Edit Office" : "Create New Office"}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Office Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Dean's Office"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="code">Office Code</Label>
                  <Input
                    id="code"
                    placeholder="e.g., deans_office"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Unique identifier (lowercase, underscores)
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Brief description of this office..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSubmit}>
                    {editingOffice ? "Update" : "Create"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {offices.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Building className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No offices configured</p>
            <p className="text-sm">Click "Add Office" to create one</p>
          </div>
        ) : (
          <div className="space-y-3">
            {offices.map((office) => (
              <div
                key={office.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{office.name}</span>
                    <Badge variant="outline" className="font-mono text-xs">
                      {office.code}
                    </Badge>
                    {!office.is_active && (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                  </div>
                  {office.description && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {office.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`status-${office.id}`} className="text-xs text-muted-foreground">
                      Active
                    </Label>
                    <Switch
                      id={`status-${office.id}`}
                      checked={office.is_active}
                      onCheckedChange={() => toggleOfficeStatus(office)}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(office)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => deleteOffice(office)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
