import type { Request, Response } from 'express'
import type { DishService } from '@services/dish.service.js'
import type { Dish } from '@models/dish.model.js'
import { DishNotFoundError } from '@errors/DomainErrors.js'

export class DishController {
    constructor(private readonly dishService: DishService) {}

    create = async (req: Request, res: Response): Promise<void> => {
        const body = req.body ?? {}
        const dish = await this.dishService.create({
            name: body.name,
            description: body.description ?? null,
            price: body.price,
            category: body.category,
            available: body.available ?? true,
            restaurantId: req.params.restaurantId as string,
            ingredients: body.ingredients ?? []
        })
        res.status(201).json(this.toJSON(dish))
    }

    getAll = async (req: Request, res: Response): Promise<void> => {
        const dishes = await this.dishService.findByRestaurantId(req.params.restaurantId as string)
        res.status(200).json(dishes.map(d => this.toJSON(d)))
    }

    getById = async (req: Request, res: Response): Promise<void> => {
        const dish = await this.dishService.findById(req.params.id as string)
        if (!dish) {
            throw new DishNotFoundError()
        }
        res.status(200).json(this.toJSON(dish))
    }

    update = async (req: Request, res: Response): Promise<void> => {
        const body = req.body ?? {}
        const dish = await this.dishService.update(req.params.id as string, {
            name: body.name,
            description: body.description ?? null,
            price: body.price,
            category: body.category,
            available: body.available,
            ingredients: body.ingredients ?? []
        })
        res.status(200).json(this.toJSON(dish))
    }

    delete = async (req: Request, res: Response): Promise<void> => {
        await this.dishService.delete(req.params.id as string)
        res.status(204).send()
    }

    getPublic = async (req: Request, res: Response): Promise<void> => {
        const dishes = await this.dishService.findByRestaurantId(req.params.restaurantId as string)
        const availableDishes = dishes.filter(d => d.available)
        res.status(200).json(availableDishes.map(d => this.toJSON(d)))
    }

    private toJSON(dish: Dish) {
        return {
            id: dish.id,
            name: dish.name,
            description: dish.description,
            price: dish.price,
            category: dish.category,
            available: dish.available,
            restaurantId: dish.restaurantId,
            ingredients: dish.ingredients.map(i => ({
                ingredientId: i.ingredientId,
                quantity: i.quantity
            })),
            createdAt: dish.createdAt,
            updatedAt: dish.updatedAt
        }
    }
}
