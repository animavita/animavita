import * as Joi from "joi";
import { userValidationSchema } from "./user";

export const signUpValidationSchema = userValidationSchema
  .fork(["id"], (schema) => schema.forbidden())
  .fork(["name", "email", "password", "location"], (schema) =>
    schema.required()
  )
  .keys({ acceptedTerms: Joi.boolean().valid(true).required() });

export const signInValidationSchema = userValidationSchema
  .fork(["id"], (schema) => schema.forbidden())
  .fork(["email", "password"], (schema) =>
    schema.required()
  );

export const deleteAccountValidationSchema = Joi.object({
  password: userValidationSchema.extract("password").required(),
});
