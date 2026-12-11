export type Role='admin'|'member'
export interface Member {id:string;role:Role}
export interface Article {id:string;name:string;category:string;variant:string;unit:string;kind:'consumable'|'equipment';stocks:Record<string,number>;owner:string;threshold:number;stock:number;archived:boolean;revision?:string;needsReconciliation?:boolean;ownStocks?:Record<string,number>|null;borrowedStocks?:Record<string,number>}
export interface Loan {id:string;articleId:string;direction:'out'|'in';person:string;due:string;remaining:number;quantity:number;note:string;locationId:string;revision?:string;startedAt?:string;closedAt?:string;conditionStart?:string|null;borrowedStocks?:Record<string,number>;returns?:{at:string;quantity:number;locationId:string;condition:string|null;note:string}[]}
export interface Kit {id:string;name:string;components:{articleId:string;quantity:number}[];available:number;revision?:string;archived?:boolean}
export interface Movement {id:string;action:string;articleId?:string;quantity?:number;actor:string;at:string;note?:string;locationId?:string;toLocationId?:string;accepted:boolean;error?:string;cancelled?:boolean;delta?:number;before?:number;after?:number;revision?:number}
export interface Location {id:string;name:string;revision?:string}
export interface Snapshot {apiVersion?:number;syncEnabled?:boolean;catalog?:CatalogOption[];locations:Location[];syncStatus?:string;resolution?:'accepted'|'rejected'|'cancelled';articles:Article[];loans:Loan[];kits:Kit[];history:Movement[];member:Member;writeEnabled:boolean}
export interface Command {action:string;requestId?:string;[key:string]:unknown}

export interface HistoryPage {items:Movement[];page:number;pageSize:number;total:number;pages:number}

export interface Account {username:string;member_id:string;role:Role;enabled:boolean;version:string;updatedAt:string|null}
export interface SystemHealth {checkedAt:string;locks:{scope:string;status:string;acquiredAt?:string|null}[];journal:{status:string;revision:number|null;events:number|null;rejected:number|null;unresolved:number|null};sync:{status:string;revision:number|null;syncedAt:string|null};backup:{status:string};capacity:{status:string}}

export interface CatalogOption {kind:'category'|'unit';name:string;active:boolean;integer:boolean;revision:string}
