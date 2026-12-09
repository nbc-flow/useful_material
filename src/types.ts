export type Role='admin'|'member'
export interface Member {id:string;role:Role}
export interface Article {id:string;name:string;category:string;variant:string;unit:string;kind:'consumable'|'equipment';location:string;owner:string;threshold:number;stock:number;archived:boolean}
export interface Loan {id:string;articleId:string;direction:'out'|'in';person:string;due:string;remaining:number;quantity:number;note:string}
export interface Kit {id:string;name:string;components:{articleId:string;quantity:number}[];available:number}
export interface Movement {id:string;action:string;articleId?:string;quantity?:number;actor:string;at:string;note?:string;accepted:boolean;error?:string}
export interface Snapshot {articles:Article[];loans:Loan[];kits:Kit[];history:Movement[];member:Member;writeEnabled:boolean}
export interface Command {action:string;requestId?:string;[key:string]:unknown}
