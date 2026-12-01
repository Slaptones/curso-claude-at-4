import type { Request, Response } from 'express'
import type { LoginUseCase } from '@employee/application/LoginUseCase.js'
import type { RegisterClientUseCase } from '@employee/application/RegisterClientUseCase.js'

export class AuthController {
    constructor(
        private loginUseCase: LoginUseCase,
        private registerClientUseCase?: RegisterClientUseCase
    ) {}

    login = async (req: Request, res: Response): Promise<void> => {
        const body = req.body ?? {}
        const result = await this.loginUseCase.execute({
            email: body.email,
            passwordRaw: body.password
        })
        res.status(200).json(result)
    }

    register = async (req: Request, res: Response): Promise<void> => {
        const body = req.body ?? {}
        if (!this.registerClientUseCase) {
            throw new Error('RegisterClientUseCase not configured')
        }
        const result = await this.registerClientUseCase.execute({
            firstName: body.firstName,
            lastName: body.lastName,
            email: body.email,
            password: body.password
        })
        res.status(201).json(result)
    }
}
