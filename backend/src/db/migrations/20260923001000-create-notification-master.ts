'use strict'
import { QueryInterface, DataTypes, Sequelize } from 'sequelize'
module.exports = {
  up: async (queryInterface: QueryInterface, Sequelize: Sequelize) => {
    await queryInterface.createTable('notification', {
      notification_id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      uuid: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4(),
        allowNull: false
      },
      channel: {
        type: DataTypes.STRING,
        allowNull: false
      },
      to_address: {
        type: DataTypes.STRING,
        allowNull: false
      },
      template_name: {
        type: DataTypes.STRING,
        allowNull: false
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false
      },
      payload: {
        type: DataTypes.JSONB
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    })
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable('notification')
  }
}
