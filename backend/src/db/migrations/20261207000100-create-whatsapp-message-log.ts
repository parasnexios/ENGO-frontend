'use strict'
import { QueryInterface, DataTypes, Sequelize } from 'sequelize'

module.exports = {
  up: async (queryInterface: QueryInterface, Sequelize: Sequelize) => {
    await queryInterface.createTable('whatsapp_message_log', {
      log_id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      recipient_name: {
        type: DataTypes.STRING,
        allowNull: true
      },
      recipient_number: {
        type: DataTypes.STRING,
        allowNull: false
      },
      jid: {
        type: DataTypes.STRING,
        allowNull: true
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      source: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'DIRECT'
      },
      status: {
        type: DataTypes.ENUM('SENT', 'FAILED'),
        allowNull: false,
        defaultValue: 'SENT'
      },
      error_message: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    })
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable('whatsapp_message_log')
  }
}
