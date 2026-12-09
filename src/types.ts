export type Role='admin'|'member'
export interface Member {id:string;role:Role}
export interface Article {id:string;name:string;category:string;variant:string;unit:string;kind:'consumable'|'equipment';stocks:Record<string,number>;owner:string;threshold:number;stock:number;archived:boolean}
export interface Loan {id:string;articleId:string;direction:'out'|'in';person:string;due:string;remaining:number;quantity:number;note:string;locationId:string}
export interface Kit {id:string;name:string;components:{articleId:string;quantity:number}[];available:number}
export interface Movement {id:string;action:string;articleId?:string;quantity?:number;actor:string;at:string;note?:string;locationId?:string;toLocationId?:string;accepted:boolean;error?:string;cancelled?:boolean;delta?:number}
export interface Location {id:string;name:string}
export interface Snapshot {locations:Location[];syncStatus?:string;resolution?:'accepted'|'rejected'|'cancelled';articles:Article[];loans:Loan[];kits:Kit[];history:Movement[];member:Member;writeEnabled:boolean}
export interface Command {action:string;requestId?:string;[key:string]:unknown}
