import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

// Build the schema from provided error messages (server-supplied)
export const createFormSchema = (errors: {
  required: string;
  invalidEmail: string;
  maxLength: string;
  consent: string;
}) =>
  z.object({
    firstName: z.string().trim().min(1, { message: errors.required }),
    email: z.string().trim().email({ message: errors.invalidEmail }),
    companyName: z.string().optional(),
    phone: z.string().optional(),
    subject: z.string().optional(),
    aumBand: z.string().optional(),
    horizon: z.string().optional(),
    serviceInterest: z.string().optional(),
    message: z
      .string()
      .trim()
      .min(1, { message: errors.required })
      .max(500, { message: errors.maxLength }),
    consent: z.boolean().refine((val) => val === true, {
      message: errors.consent,
    }),
  });

export type FormValues = z.infer<ReturnType<typeof createFormSchema>>;
export const contactResolver = (errors: Parameters<typeof createFormSchema>[0]) =>
  zodResolver(createFormSchema(errors));
