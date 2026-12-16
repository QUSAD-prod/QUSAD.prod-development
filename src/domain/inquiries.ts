export const stages = ['Новая','На уточнении','Оценка','Предложение отправлено','Договор','В работе','Закрыта','Отказ','Спам'] as const;
export type Stage = typeof stages[number];
export const currencies = ['RUB','USD','EUR'] as const;
export type Currency = typeof currencies[number];
export const terms = 'local-demo-v1';
export type Language = 'ru'|'en';
export const proposalFields = {
  contractor:['Исполнитель','Contractor'],client:['Заказчик','Client'],goal:['Задача','Goal'],
  scope:['Состав работ','Scope'],excluded:['Исключения','Exclusions'],schedule:['Этапы и сроки','Milestones and timeline'],
  payment:['Порядок оплаты','Payment terms'],expires:['Действует до','Valid until'],
};
export type Proposal = Record<keyof typeof proposalFields,string> & {amount:number; currency:Currency; lang:Language};
export type Version = Proposal & {number:number;created:string};
export type Inquiry = {
  id:string; requestId:string; version:number; lang:Language; created:string; origin:string;
  currency:Currency; subject:string; terms:string; status:Stage; owner:string; reminder:string;
  history:{time:string;status:Stage;note:string;owner:string;reminder:string}[];
  proposals:Version[];
};
