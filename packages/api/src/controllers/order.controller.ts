import type { Request, Response } from 'express'
import type { OrderService } from '@services/order.service.js'

export class OrderController {
    constructor(private readonly orderService: OrderService) {}

    async createOrder(req: Request, res: Response): Promise<void> {
        const { restaurantId, tableId, items } = req.body ?? {}
        const user = (req as any).user
        const clientId = user?.id ?? null
        const order = await this.orderService.create({
            restaurantId,
            tableId: tableId ?? null,
            clientId,
            items: items ?? []
        })
        res.status(201).json(order)
    }

    async getActiveOrders(req: Request, res: Response): Promise<void> {
        const { restaurantId } = req.query
        if (!restaurantId || typeof restaurantId !== 'string') {
            res.status(400).json({ error: 'restaurantId is required' })
            return
        }

        const orders = await this.orderService.listActive(restaurantId)
        res.status(200).json(orders)
    }

    async getMyOrders(req: Request, res: Response): Promise<void> {
        const user = (req as any).user
        if (!user?.id) {
            res.status(401).json({ error: 'Unauthorized' })
            return
        }
        const orders = await this.orderService.getByClientId(user.id)
        res.status(200).json(orders)
    }

    async getById(req: Request, res: Response): Promise<void> {
        const order = await this.orderService.getById(req.params.id as string)
        res.status(200).json(order)
    }

    async updateItemStatus(req: Request, res: Response): Promise<void> {
        const orderId = req.params.orderId as string
        const itemId = req.params.itemId as string
        const { status } = req.body ?? {}

        await this.orderService.updateItemStatus(orderId, itemId, status)
        res.status(204).send()
    }
}
