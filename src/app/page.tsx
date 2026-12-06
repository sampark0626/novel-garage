import { AuthGate } from "@/components/AuthGate";
import { AuthorGatewayClient } from "@/components/AuthorGatewayClient";

export default function RootGatewayPage() {
  return (
    <AuthGate requireRole="author">
      <AuthorGatewayClient />
    </AuthGate>
  );
}
