import customer from "../../customer.generated.json";

export const business = {
  legalName: customer.identity.legal_name,
} as const;
