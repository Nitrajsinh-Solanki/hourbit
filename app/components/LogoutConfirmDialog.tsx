"use client";

import { LogOut } from "lucide-react";
import { Alert } from "./ui/Alert";
import Button from "./ui/Button";
import { Dialog } from "./ui/Dialog";

type LogoutConfirmDialogProps = {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
  error?: string | null;
};

export default function LogoutConfirmDialog({
  open,
  onCancel,
  onConfirm,
  isLoading = false,
  error = null,
}: LogoutConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title="Log out of Hour Bit?"
      description="Are you sure you want to end your session? You can sign in again at any time."
      icon={<LogOut size={20} aria-hidden="true" />}
      loading={isLoading}
      footer={<>
        <Button variant="outline" onClick={onCancel} disabled={isLoading}>Stay signed in</Button>
        <Button variant="danger" onClick={onConfirm} loading={isLoading}>
          {isLoading ? "Logging out…" : "Yes, log out"}
        </Button>
      </>}
    >
      {error ? <Alert variant="danger">{error}</Alert> : null}
    </Dialog>
  );
}
