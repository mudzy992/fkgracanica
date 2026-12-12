import type { ComponentType } from 'react';
import type { OwnedTicketQr } from '../../../lib/ticket-qr-dialog.mjs';
export function TicketQrContent(props: { result: OwnedTicketQr | null; QrImage: ComponentType<{ value: string; alt: string; size?: number; className?: string }> }): import('react').ReactElement;
