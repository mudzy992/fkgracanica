export type ContactMessage={id:string;name:string;email:string;subject?:string|null;message:string;isRead:boolean;createdAt:string};
export type Subscriber={id:string;email:string;isActive:boolean;createdAt:string};
export type CampaignStatus='DRAFT'|'SENDING'|'SENT'|'FAILED';
export type NewsletterCampaign={id:string;subject:string;htmlBody:string;textBody:string;ctaLabel?:string|null;ctaUrl?:string|null;status:CampaignStatus;sentAt?:string|null;sentCount:number;failCount:number;targetCount:number;createdAt:string};
export function campaignLabel(status:CampaignStatus){return({DRAFT:'Nacrt',SENDING:'Šalje se',SENT:'Poslano',FAILED:'Neuspjelo'} as const)[status];}
export function campaignProgress(campaign:NewsletterCampaign){return campaign.status==='DRAFT'?'—':`poslano ${campaign.sentCount}/${campaign.targetCount} · čeka ${Math.max(0,campaign.targetCount-campaign.sentCount-campaign.failCount)} · neuspjelo ${campaign.failCount}`;}
export function campaignPercent(campaign:NewsletterCampaign){return campaign.targetCount>0?Math.min(100,Math.round(((campaign.sentCount+campaign.failCount)/campaign.targetCount)*100)):0;}
export function validCampaign(subject:string,textBody:string,ctaEnabled:boolean,ctaLabel:string,ctaUrl:string){if(!subject.trim()||!textBody.trim())return false;if(!ctaEnabled)return true;try{const url=new URL(ctaUrl);return ['http:','https:'].includes(url.protocol)&&!!ctaLabel.trim();}catch{return false;}}
