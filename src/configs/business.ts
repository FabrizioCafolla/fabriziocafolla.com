import customer from "../../customer.generated.json";

export const business = {
  legalName: customer.identity.legal_name,
} as const;

/** The owner as the home page's structured data and the contact page show him. */
export const person = {
  jobTitle: "DevOps & Platform Engineer",
  description:
    "Fabrizio Cafolla is a DevOps & Platform Engineer specializing in cloud architecture (AWS, GCP), CI/CD automation, and infrastructure as code with Terraform. Founder of European OpenSource and Italia Open-Source. Community Manager at Latina in Tech.",
  email: "contact@fabriziocafolla.com",
  linkedin: {
    url: "https://www.linkedin.com/in/fabrizio-cafolla/",
    handle: "fabrizio-cafolla",
  },
  github: "https://github.com/FabrizioCafolla",
  sessionize: "https://sessionize.com/fabrizio-cafolla/",
} as const;
